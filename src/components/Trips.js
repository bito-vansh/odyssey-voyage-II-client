import PropTypes from 'prop-types';
import React, {useRef, useState} from 'react';
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Box,
  Button,
  Heading,
  Link,
  StackDivider,
  Tag,
  Text,
  VStack,
  Wrap,
  useToast
} from '@chakra-ui/react';
import {
  Content,
  Image,
  InnerContainer,
  ListingReviews,
  OuterContainer
} from './Card';
import {GUEST_TRIPS} from '../pages/trips';
import {PAST_GUEST_TRIPS} from '../pages/past-trips';
import {Link as RouterLink, useLocation} from 'react-router-dom';
import {gql, useMutation} from '@apollo/client';

export const SUBMIT_REVIEW = gql`
  mutation SubmitReview(
    $bookingId: ID!
    $hostReview: ReviewInput!
    $locationReview: ReviewInput!
  ) {
    submitHostAndLocationReviews(
      bookingId: $bookingId
      hostReview: $hostReview
      locationReview: $locationReview
    ) {
      success
      message
      hostReview {
        id
        text
        rating
      }
      locationReview {
        id
        text
        rating
      }
    }
  }
`;

export const CANCEL_BOOKING = gql`
  mutation CancelBooking($bookingId: ID!) {
    cancelBooking(bookingId: $bookingId) {
      success
      message
    }
  }
`;

function Trip({trip, isPast}) {
  const hasReviews = trip.locationReview !== null && trip.hostReview !== null;
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const cancelRef = useRef();
  const toast = useToast();

  const [cancelBooking, {loading: cancelLoading}] = useMutation(
    CANCEL_BOOKING,
    {
      variables: {bookingId: trip.id},
      refetchQueries: [{query: GUEST_TRIPS}],
      onCompleted: data => {
        setIsDialogOpen(false);
        if (data.cancelBooking.success) {
          toast({
            title: 'Booking cancelled',
            description: data.cancelBooking.message,
            status: 'success',
            duration: 5000,
            isClosable: true
          });
        } else {
          toast({
            title: 'Cancellation failed',
            description: data.cancelBooking.message,
            status: 'error',
            duration: 5000,
            isClosable: true
          });
        }
      },
      onError: () => {
        setIsDialogOpen(false);
        toast({
          title: 'Something went wrong',
          description: 'Please try again later.',
          status: 'error',
          duration: 5000,
          isClosable: true
        });
      }
    }
  );

  if (isPast) {
    return (
      <OuterContainer p={2}>
        <InnerContainer>
          <VStack>
            <Image
              src={trip.listing.photoThumbnail}
              alt={trip.listing.title}
              w="auto"
              h="200px"
            />
            <Content
              title={trip.listing.title}
              checkInDate={trip.checkInDate}
              checkOutDate={trip.checkOutDate}
              hasReviews={hasReviews}
              wrapperProps={{w: '355px'}}
            />
          </VStack>
          <ListingReviews
            title={trip.listing.title}
            isPast={isPast}
            trip={trip}
            mutationConfig={{
              mutation: SUBMIT_REVIEW,
              mutationOptions: {
                variables: {
                  bookingId: trip.id
                },
                // NOTE: for the scope of this project, we've opted for the simpler refetch approach
                // another, more optimized option is to update the cache directly -- https://www.apollographql.com/docs/react/data/mutations/#updating-the-cache-directly
                refetchQueries: [{query: PAST_GUEST_TRIPS}]
              }
            }}
          />
        </InnerContainer>
      </OuterContainer>
    );
  } else {
    return (
      <OuterContainer p={2}>
        <InnerContainer>
          <Wrap align="center" spacing="4">
            <Image
              src={trip.listing.photoThumbnail}
              alt={trip.listing.title}
              w="auto"
              h="200px"
            />
            <Content
              title={trip.listing.title}
              checkInDate={trip.checkInDate}
              checkOutDate={trip.checkOutDate}
              wrapperProps={{ml: '4'}}
            >
              {trip.status === 'CURRENT' ? (
                <Tag
                  h="18px"
                  w="300px"
                  rounded="xl"
                  bgColor="#425C0A"
                  color="white"
                  justifyContent="center"
                >
                  You&apos;re staying here right now!
                </Tag>
              ) : (
                <Button
                  size="sm"
                  colorScheme="red"
                  variant="outline"
                  mt="2"
                  onClick={() => setIsDialogOpen(true)}
                  isLoading={cancelLoading}
                >
                  Cancel booking
                </Button>
              )}
            </Content>
          </Wrap>
        </InnerContainer>

        <AlertDialog
          isOpen={isDialogOpen}
          leastDestructiveRef={cancelRef}
          onClose={() => {
            if (!cancelLoading) setIsDialogOpen(false);
          }}
        >
          <AlertDialogOverlay>
            <AlertDialogContent>
              <AlertDialogHeader fontSize="lg" fontWeight="bold">
                Cancel Booking
              </AlertDialogHeader>

              <AlertDialogBody>
                Are you sure you want to cancel your stay at{' '}
                <Text as="span" fontWeight="semibold">
                  {trip.listing.title}
                </Text>
                ?{' '}
                {trip.totalPrice !== null && trip.totalPrice !== undefined
                  ? `You will receive a full refund of \u00A4${trip.totalPrice}.`
                  : 'Your booking will be cancelled.'}
              </AlertDialogBody>

              <AlertDialogFooter>
                <Button ref={cancelRef} onClick={() => setIsDialogOpen(false)}>
                  Keep booking
                </Button>
                <Button
                  colorScheme="red"
                  onClick={cancelBooking}
                  ml={3}
                  isLoading={cancelLoading}
                >
                  Yes, cancel
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialogOverlay>
        </AlertDialog>
      </OuterContainer>
    );
  }
}

Trip.propTypes = {
  trip: PropTypes.object,
  isPast: PropTypes.bool
};

export default function Trips({trips, isPast = false}) {
  const {pathname} = useLocation();

  return (
    <>
      <Heading as="h1" mb="4">
        My trips
      </Heading>
      <Box
        as="nav"
        w="full"
        mb="4"
        fontSize="lg"
        borderBottomWidth="1px"
        borderBottomColor="gray.200"
      >
        <Link
          as={RouterLink}
          to="/trips"
          mr="8"
          fontWeight={pathname === '/trips' ? 'bold' : 'normal'}
          color={pathname === '/trips' ? 'indigo.dark' : 'gray.dark'}
        >
          Upcoming
        </Link>
        <Link
          as={RouterLink}
          to="/past-trips"
          fontWeight={pathname === '/past-trips' ? 'bold' : 'normal'}
          color={pathname === '/past-trips' ? 'indigo.dark' : 'gray.dark'}
        >
          Past trips
        </Link>
      </Box>

      <VStack spacing="6" divider={<StackDivider />}>
        {trips.map((trip, i) => {
          return (
            <Trip
              key={`${trip.listing.title}-${i}`}
              trip={trip}
              isPast={isPast}
            />
          );
        })}
      </VStack>
    </>
  );
}

Trips.propTypes = {
  trips: PropTypes.array.isRequired,
  isPast: PropTypes.bool
};
